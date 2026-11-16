const privateIpv4 = /^(?:127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[0-1])\.)/;

export function isPublicHostname(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return Boolean(
    host &&
      host !== "localhost" &&
      !host.endsWith(".localhost") &&
      !host.endsWith(".local") &&
      !host.includes(":") &&
      !privateIpv4.test(host),
  );
}

export function approvedImageHosts() {
  return (process.env.IMPORT_IMAGE_HOST_ALLOWLIST ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase().replace(/\.$/, ""))
    .filter((host) => host.length > 0 && !host.includes("/") && !host.includes(":"));
}

export function approvedImageUrl(value: string, hosts: readonly string[] = approvedImageHosts()) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    return null;
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!isPublicHostname(hostname)) {
    return null;
  }

  const allowed = hosts.some(
    (host) => hostname === host || hostname.endsWith(`.${host}`),
  );
  if (!allowed) {
    return null;
  }

  return url.toString();
}
