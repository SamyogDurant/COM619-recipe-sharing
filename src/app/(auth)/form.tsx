// SPDX-License-Identifier: Apache-2.0
"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { submitAccount } from "./actions";
import styles from "./account.module.css";

export default function AccountForm({ mode }: { mode: "register" | "login" }) {
  const register = mode === "register";
  const [error, action, pending] = useActionState(
    submitAccount.bind(null, mode),
    "",
  );
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  return (
    <main className={styles.shell}>
      <section className={styles.card}>
        <h1>{register ? "Create your account" : "Welcome back"}</h1>
        <p>
          {register
            ? "Save your favourites and share your own recipes."
            : "Log in to your Forkful account."}
        </p>
        <form action={action}>
          {register && (
            <label>
              Username
              <input
                name="username"
                autoComplete="username"
                required
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9_]{3,30}"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <small>3–30 letters, numbers or underscores</small>
            </label>
          )}
          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete={register ? "email" : "username"}
              maxLength={254}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={register ? 12 : 1}
              maxLength={72}
            />
            {register && <small>At least 12 characters, up to 72 bytes</small>}
          </label>
          {error && <div role="alert">{error}</div>}
          <button disabled={pending}>
            {pending ? "Please wait…" : register ? "Create account" : "Log in"}
          </button>
        </form>
        <p>
          {register ? "Already registered? " : "New to Forkful? "}
          <Link href={register ? "/login" : "/register"}>
            {register ? "Log in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
