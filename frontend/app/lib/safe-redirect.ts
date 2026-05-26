const localRedirectBase = "https://astronet.local"

export function getSafeRedirectPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/"
  }

  if (value.includes("\\")) {
    return "/"
  }

  try {
    const url = new URL(value, localRedirectBase)

    if (url.origin !== localRedirectBase) {
      return "/"
    }

    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return "/"
  }
}
