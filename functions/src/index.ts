import * as admin from "firebase-admin";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import sgMail from "@sendgrid/mail";

admin.initializeApp();
const db = admin.firestore();

// Set your SendGrid API key in Firebase config:
// firebase functions:config:set sendgrid.key="YOUR_SENDGRID_API_KEY" sendgrid.from="noreply@yourapp.com"
// OR set as environment variable SENDGRID_API_KEY
const SENDGRID_KEY = process.env.SENDGRID_API_KEY || "";
const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || "noreply@fincap.app";

if (SENDGRID_KEY) {
  sgMail.setApiKey(SENDGRID_KEY);
}

// ─── Helper: Send email ───────────────────────────────────────────────
async function sendEmail(to: string, subject: string, html: string) {
  if (!SENDGRID_KEY) {
    console.log("SendGrid not configured. Skipping email:", subject);
    return;
  }
  try {
    await sgMail.send({ to, from: FROM_EMAIL, subject, html });
    console.log(`Email sent to ${to}: ${subject}`);
  } catch (err) {
    console.error("Email send failed:", err);
  }
}

// ─── Helper: Get period start timestamps ──────────────────────────────
function getPeriodStarts() {
  const now = new Date();
  const dayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const dow = now.getDay();
  const diffToMon = dow === 0 ? 6 : dow - 1;
  const weekStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - diffToMon,
  ).getTime();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  return { dayStart, weekStart, monthStart };
}

// ─── Helper: Sum expenses since timestamp ─────────────────────────────
async function sumSince(userId: string, since: number): Promise<number> {
  const snap = await db
    .collection("users")
    .doc(userId)
    .collection("expenses")
    .where("createdAt", ">=", since)
    .get();
  let total = 0;
  snap.forEach((doc) => {
    total += doc.data().amount || 0;
  });
  return total;
}

// ═══════════════════════════════════════════════════════════════════════
// FUNCTION 1: On new expense — check limits and send warning email
// ═══════════════════════════════════════════════════════════════════════
export const onExpenseCreated = onDocumentCreated(
  "users/{userId}/expenses/{expenseId}",
  async (event) => {
    const userId = event.params.userId;
    const data = event.data?.data();
    if (!data) return;

    // Get user email
    let userEmail: string;
    try {
      const userRecord = await admin.auth().getUser(userId);
      userEmail = userRecord.email || "";
      if (!userEmail) return;
    } catch {
      return;
    }

    // Get limits
    const limitsDoc = await db
      .collection("users")
      .doc(userId)
      .collection("limits")
      .doc("config")
      .get();

    if (!limitsDoc.exists) return;
    const limits = limitsDoc.data()!;

    const { dayStart, weekStart, monthStart } = getPeriodStarts();

    const warnings: string[] = [];

    if (limits.dailyLimit) {
      const spent = await sumSince(userId, dayStart);
      const pct = ((spent / limits.dailyLimit) * 100).toFixed(1);
      if (spent > limits.dailyLimit) {
        warnings.push(
          `<b>Daily limit exceeded:</b> ₹${spent.toFixed(0)} spent / ₹${limits.dailyLimit} limit (${pct}%)`,
        );
      }
    }

    if (limits.weeklyLimit) {
      const spent = await sumSince(userId, weekStart);
      const pct = ((spent / limits.weeklyLimit) * 100).toFixed(1);
      if (spent > limits.weeklyLimit) {
        warnings.push(
          `<b>Weekly limit exceeded:</b> ₹${spent.toFixed(0)} spent / ₹${limits.weeklyLimit} limit (${pct}%)`,
        );
      }
    }

    if (limits.monthlyLimit) {
      const spent = await sumSince(userId, monthStart);
      const pct = ((spent / limits.monthlyLimit) * 100).toFixed(1);
      if (spent > limits.monthlyLimit) {
        warnings.push(
          `<b>Monthly limit exceeded:</b> ₹${spent.toFixed(0)} spent / ₹${limits.monthlyLimit} limit (${pct}%)`,
        );
      }
    }

    if (warnings.length === 0) return;

    const html = `
      <h2>⚠️ Spending Limit Alert — FinCap</h2>
      <p>You've exceeded the following spending limits:</p>
      <ul>${warnings.map((w) => `<li>${w}</li>`).join("")}</ul>
      <p>Consider reviewing your expenses in the FinCap app.</p>
    `;

    await sendEmail(userEmail, "⚠️ FinCap: Spending Limit Exceeded", html);
  },
);

// ═══════════════════════════════════════════════════════════════════════
// FUNCTION 2: Monthly check — congratulate if monthly limit not exceeded
// Runs at 9 AM on the 1st of every month
// ═══════════════════════════════════════════════════════════════════════
export const monthlyCongrats = onSchedule(
  { schedule: "0 9 1 * *", timeZone: "Asia/Kolkata" },
  async () => {
    // Previous month
    const now = new Date();
    const prevMonthStart = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1,
    ).getTime();
    const prevMonthEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    ).getTime();

    // Get all users who have limits set
    const usersSnap = await db.collection("users").listDocuments();

    for (const userDoc of usersSnap) {
      const limitsDoc = await userDoc.collection("limits").doc("config").get();
      if (!limitsDoc.exists) continue;

      const limits = limitsDoc.data()!;
      if (!limits.monthlyLimit) continue;

      // Sum expenses for the previous month
      const expSnap = await userDoc
        .collection("expenses")
        .where("createdAt", ">=", prevMonthStart)
        .where("createdAt", "<", prevMonthEnd)
        .get();

      let total = 0;
      expSnap.forEach((doc) => {
        total += doc.data().amount || 0;
      });

      if (total <= limits.monthlyLimit) {
        // Congrats!
        let userEmail: string;
        try {
          const userRecord = await admin.auth().getUser(userDoc.id);
          userEmail = userRecord.email || "";
          if (!userEmail) continue;
        } catch {
          continue;
        }

        const pct = ((total / limits.monthlyLimit) * 100).toFixed(1);
        const html = `
          <h2>🎉 Congratulations!</h2>
          <p>You completed last month <b>within your budget</b>!</p>
          <ul>
            <li><b>Monthly Limit:</b> ₹${limits.monthlyLimit}</li>
            <li><b>Total Spent:</b> ₹${total.toFixed(0)}</li>
            <li><b>Usage:</b> ${pct}%</li>
          </ul>
          <p>Great job staying on track! Keep it up with FinCap. 💪</p>
        `;

        await sendEmail(
          userEmail,
          "🎉 FinCap: You stayed within budget!",
          html,
        );
      }
    }
  },
);
