const KEY = "subly-onboarded";

export const isOnboarded = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
};

export const markOnboarded = () => {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* storage unavailable */
  }
};
