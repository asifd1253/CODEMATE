import axios from "axios";
import { BASE_URL } from "./constants";

export const billing = axios.create({
  baseURL: BASE_URL + "/billing",
  withCredentials: true,
  timeout: 30000,
  headers: { "X-CodeMate-Billing": "1" },
});

export const price = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount / 100);

let loading;
export function loadCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      function fail() {
        loading = null;
        script.remove();
        reject(new Error("Checkout unavailable"));
      }
      script.onload = () =>
        window.Razorpay ? resolve(window.Razorpay) : fail();
      script.onerror = fail;
      document.head.appendChild(script);
    });
  return loading;
}
