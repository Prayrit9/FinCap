import RazorpayCheckout from "react-native-razorpay";

export interface PaymentOptions {
  amount: number; // in rupees
  description: string;
  userEmail: string;
  userName?: string;
}

export interface PaymentResult {
  success: boolean;
  paymentId?: string;
  orderId?: string;
  error?: string;
}

/**
 * Initiate UPI payment via Razorpay
 * User completes payment → returns paymentId to be logged with expense
 */
export async function initiateUPIPayment(
  options: PaymentOptions,
): Promise<PaymentResult> {
  try {
    const razorpayKey = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID;
    if (!razorpayKey) {
      return {
        success: false,
        error: "Razorpay API key not configured",
      };
    }

    const paymentOptions = {
      description: options.description,
      image: "https://fincap.app/icon.png", // Update with your logo
      currency: "INR",
      key: razorpayKey,
      amount: Math.round(options.amount * 100), // Convert to paise
      name: "FinCap",
      prefill: {
        email: options.userEmail,
        contact: "", // Add if you have user phone
      },
      // Force UPI only
      method: {
        upi: true,
        netbanking: false,
        wallet: false,
        card: false,
      },
      timeout: 10 * 60, // 10 minutes
      notes: {
        app: "fincap",
        expense_type: options.description,
      },
    };

    const data = await RazorpayCheckout.open(paymentOptions);

    return {
      success: true,
      paymentId: data.razorpay_payment_id,
      orderId: data.razorpay_order_id,
    };
  } catch (error: any) {
    return {
      success: false,
      error:
        error?.description || error?.message || "Payment failed. Try again.",
    };
  }
}

/**
 * For backend: Verify payment signature (security measure)
 * This runs on your server, not on the app
 */
export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string,
): boolean {
  // This should be called from your backend
  // const crypto = require("crypto");
  // const message = `${orderId}|${paymentId}`;
  // const hash = crypto
  //   .createHmac("sha256", secret)
  //   .update(message)
  //   .digest("hex");
  // return signature === hash;
  return true; // Placeholder - real implementation on backend
}
