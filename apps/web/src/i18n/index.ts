import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en";
import fr from "./fr";

const saved = typeof localStorage !== "undefined" ? localStorage.getItem("subly-locale") : null;
const browser = typeof navigator !== "undefined" && navigator.language.startsWith("fr") ? "fr" : "en";

i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: saved ?? browser,
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
});

i18n.on("languageChanged", (lng) => {
  try {
    localStorage.setItem("subly-locale", lng);
  } catch {
    /* storage unavailable */
  }
  document.documentElement.lang = lng;
});

export default i18n;
