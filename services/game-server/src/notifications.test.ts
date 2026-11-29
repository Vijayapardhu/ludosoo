import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("firebase-admin/messaging", () => ({
  getMessaging: vi.fn(() => ({
    send: vi.fn(),
  })),
}));

const { getMessaging } = await import("firebase-admin/messaging");
const { sendNotification } = await import("./notifications.js");

describe("sendNotification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls messaging.send with correct payload and returns true on success", async () => {
    const mockSend = vi.fn().mockResolvedValue("message-id");
    (
      getMessaging as unknown as { (): { send: typeof mockSend } }
    ).mockReturnValue({ send: mockSend });

    const ok = await sendNotification("test-token-123", "Title", "Body", {
      key: "val",
    });

    expect(ok).toBe(true);
    expect(mockSend).toHaveBeenCalledOnce();
    const [arg] = mockSend.mock.calls[0];
    expect(arg.token).toBe("test-token-123");
    expect(arg.notification).toEqual({ title: "Title", body: "Body" });
    expect(arg.data).toEqual({ key: "val" });
  });

  it("returns false and logs warning when send throws", async () => {
    const mockSend = vi.fn().mockRejectedValue(new Error("sender-id-mismatch"));
    (
      getMessaging as unknown as { (): { send: typeof mockSend } }
    ).mockReturnValue({ send: mockSend });
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const ok = await sendNotification("bad-token", "T", "B");

    expect(ok).toBe(false);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    const logArg = warnSpy.mock.calls[0][0];
    expect(logArg).toContain("fcm_send_failed");
    expect(logArg).toContain("sender-id-mismatch");
    warnSpy.mockRestore();
  });
});
