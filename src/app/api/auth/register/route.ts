// SPDX-License-Identifier: Apache-2.0
import { changeSession } from "../handlers";
export async function POST(request: Request) {
  return changeSession(request, "register");
}
