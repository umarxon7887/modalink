import { describe, expect, it } from "vitest";
import { fetchSiteText, htmlToText, isPrivateIp } from "@/lib/safe-fetch";

describe("SSRF guard (spec §4.6, §10)", () => {
  it("flags private, loopback, link-local, CGNAT and mapped addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
      expect(isPrivateIp(ip), ip).toBe(true);
    }
    for (const ip of ["8.8.8.8", "93.184.216.34", "172.32.0.1", "2a00:1450:4001::1"]) expect(isPrivateIp(ip), ip).toBe(false);
  });
  it("refuses non-http schemes, credentials and internal hosts before any request", async () => {
    await expect(fetchSiteText("file:///etc/passwd")).rejects.toThrow();
    await expect(fetchSiteText("http://user:pw@example.com")).rejects.toThrow();
    await expect(fetchSiteText("http://localhost:3000")).rejects.toThrow();
    await expect(fetchSiteText("http://127.0.0.1/admin")).rejects.toThrow();
    await expect(fetchSiteText("http://169.254.169.254/latest/meta-data")).rejects.toThrow();
  });
  it("turns HTML into plain text without scripts", () => {
    expect(htmlToText("<p>Salom <b>dunyo</b></p><script>alert(1)</script>")).toBe("Salom dunyo");
  });
});
