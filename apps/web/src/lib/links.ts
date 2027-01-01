/**
 * /links share button (pen `Auj49`). The phone's share sheet where there is
 * one; otherwise the URL is copied and a toast says so. A cancelled share sheet
 * is not an error.
 */
import { island } from "./island.ts";

island("[data-links-share]", (button) => {
  const toast = document.querySelector<HTMLElement>("[data-links-toast]");
  let timer: ReturnType<typeof setTimeout> | undefined;

  const say = (text: string) => {
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (toast.hidden = true), 2200);
  };

  const onClick = async () => {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
      } catch (error) {
        if ((error as DOMException).name !== "AbortError") say("Couldn't open the share sheet");
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      say("Link copied");
    } catch {
      say(url);
    }
  };

  button.addEventListener("click", onClick);
  return () => {
    button.removeEventListener("click", onClick);
    clearTimeout(timer);
  };
});
