import { NextRequest, NextResponse } from "next/server";
import { getMe } from "../../../../lib/session";
import {
  createCodeInvite,
  createLinkInvite,
  ensureProfile,
} from "../../../../lib/friendStore";

export async function POST(req: NextRequest) {
  const me = await getMe(req);
  if (!me) {
    return NextResponse.json({ error: "Connect Spotify first." }, { status: 401 });
  }

  let type: unknown;
  try {
    ({ type } = await req.json());
  } catch {
    // fall through to the check below
  }

  if (type !== "code" && type !== "link") {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  try {
    await ensureProfile(me);

    const result =
      type === "code" ? await createCodeInvite(me) : await createLinkInvite(me);

    return NextResponse.json(result);
  } catch (err) {
    console.error("Failed to create invite:", err);
    return NextResponse.json(
      { error: "Couldn't create an invite. Try again." },
      { status: 500 }
    );
  }
}
