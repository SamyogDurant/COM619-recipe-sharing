// SPDX-License-Identifier: Apache-2.0
import Link from "next/link";
import { signOut } from "../actions";
import styles from "../account.module.css";
export default function Logout() {
  return (
    <main className={styles.shell}>
      <section className={styles.card}>
        <h1>Log out of Forkful?</h1>
        <form action={signOut}>
          <button>Log out</button>
        </form>
        <p>
          <Link href="/">Return to recipes</Link>
        </p>
      </section>
    </main>
  );
}
