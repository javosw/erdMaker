export const REPOSITORY_URL = "https://github.com/javosw/erdMaker";

declare global {
  interface Window {
    ERDMAKER_REPO_URL?: string;
  }
}

if (typeof window !== "undefined") {
  window.ERDMAKER_REPO_URL = REPOSITORY_URL;
}
