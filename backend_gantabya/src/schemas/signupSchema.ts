import z from "zod";

// E.164 phone, e.g. +9779800000000 (Nepal) or +919800000000 (India)
const contactNumber = z
  .string()
  .regex(/^\+(977|91)\d{6,12}$/, "not a valid phone number with country code");

// User signup: phone is the primary identity (verified client-side via Firebase
// SMS OTP). Email is NOT collected here — it is optional and added later.
export const signupSchema = z.object({
  name: z.string().max(20, "name is too long"),
  phone: contactNumber,
  country: z.enum(["NP", "IN"], "select your country"),
  password: z.string().min(6, "too short password"),
});

// Adding/verifying an email after signup (optional step).
export const addEmailSchema = z.object({
  email: z.email(),
});
