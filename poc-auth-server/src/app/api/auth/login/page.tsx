"use client";
import { signIn, signOut } from "next-auth/react";

export default function Login() {
  const handleMicrosoftLogin = async () => {
    // Sign out to clear existing session before OAuth login
    await signOut({ redirect: false });
    await signIn("azure-ad", { callbackUrl: "/dashboard" });
  };

  return (
    <div>
      <h1>Login</h1>
      <form
        action={async (formData) => {
          await signIn("credentials", {
            email: formData.get("email"),
            password: formData.get("password"),
            callbackUrl: "/dashboard",
          });
        }}
      >
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password" required />
        <button type="submit">Sign in</button>
      </form>
      <button onClick={handleMicrosoftLogin}>Sign in with Microsoft</button>
    </div>
  );
}