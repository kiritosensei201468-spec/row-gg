(() => {
  const cfg = window.ROW_CONFIG || {};
  let aiClient = null;
  let currentConversation = null;
  let busy = false;

  const client = () => {
    if (!aiClient && window.ROW_APP?.sb) aiClient = window.ROW_APP.sb;
    return aiClient;
  };
  const escapeText = value => String(value ?? "");
  const call = async body => {
    const sb = client();
    if (!sb) throw new Error("ROW.GG is still loading. Refresh and try again.");
    const { data, error } = await sb.functions.invoke("row-ai", { body });
    if (error || data?.error) {
      let message = data?.error || error?.message || "ROW AI request failed.";
      if (error?.context) {
        try { message = (await error.context.clone().json())?.error || message; } catch {}
      }
      throw new Error(message);
    }
    return data;
  };

  function mountChat() {
    if (document.getElementById("row-ai-launcher")) return;
    const launcher = document.createElement("button");
    launcher.id = "row-ai-launcher";
    launcher.type = "button";
    launcher.className = "row-ai-launcher";
    launcher.setAttribute("aria-label", "Open ROW AI");
    launcher.innerHTML = '<span class="row-ai-launcher-mark" aria-hidden="true">✦</span>';

    const panel = document.createElement("section");
    panel.id = "row-ai-chat";
    panel.className = "row-ai-chat";
    panel.hidden = true;
    panel.setAttribute("aria-label", "ROW AI assistant");
    panel.innerHTML = [
      '<header class="row-ai-head"><div class="row-ai-brand"><span class="row-ai-mark" aria-hidden="true">✦</span><div><strong>ROW AI</strong><small>ROW.GG Assistant</small></div></div>',
      '<div class="row-ai-head-actions"><button type="button" id="row-ai-new" title="New conversation" aria-label="New conversation">＋</button><button type="button" id="row-ai-close" aria-label="Close ROW AI">×</button></div></header>',
      '<div class="row-ai-welcome" id="row-ai-welcome"><span class="row-ai-welcome-icon">✦</span><strong>How can I help?</strong><p>Ask me about ROW.GG, quests, products or your account.</p><div class="row-ai-suggestions"><button type="button" data-prompt="How do ROW.GG quests work?">Quest help</button><button type="button" data-prompt="How do I connect Roblox?">Connect Roblox</button><button type="button" data-prompt="Where can I find ROCLIPS?">Find ROCLIPS</button></div></div>',
      '<div class="row-ai-messages" id="row-ai-messages" aria-live="polite" aria-relevant="additions text"></div>',
      '<form class="row-ai-form" id="row-ai-form"><textarea id="row-ai-input" rows="1" maxlength="1200" placeholder="Message ROW AI... (Shift+Enter for a new line)" aria-label="Message ROW AI" required></textarea><button type="submit" id="row-ai-send" aria-label="Send message" title="Send message">↑</button></form>',
      '<footer class="row-ai-foot">Enter to send · Shift+Enter for a new line · AI can make mistakes.</footer>'
    ].join("");
    document.body.append(launcher, panel);

    const messages = panel.querySelector("#row-ai-messages");
    const input = panel.querySelector("#row-ai-input");
    const form = panel.querySelector("#row-ai-form");
    const send = panel.querySelector("#row-ai-send");
    const welcome = panel.querySelector("#row-ai-welcome");

    const scrollToLatest = () => { messages.scrollTop = messages.scrollHeight; };
    const resizeInput = () => {
      input.style.height = "auto";
      const maxHeight = 132;
      input.style.height = Math.min(input.scrollHeight, maxHeight) + "px";
      input.classList.toggle("has-overflow", input.scrollHeight > maxHeight);
    };

    const addMessage = (role, content) => {
      welcome.hidden = true;
      const item = document.createElement("div");
      item.className = "row-ai-message " + (role === "user" ? "is-user" : "is-assistant");
      const label = document.createElement("small");
      label.textContent = role === "user" ? "You" : "ROW AI";
      const bubble = document.createElement("div");
      bubble.className = "row-ai-bubble";
      bubble.textContent = escapeText(content);
      item.append(label, bubble);
      messages.append(item);
      scrollToLatest();
      return item;
    };

    const setOpen = open => {
      panel.hidden = !open;
      launcher.classList.toggle("is-open", open);
      if (open) input.focus();
    };
    launcher.addEventListener("click", () => setOpen(panel.hidden));
    panel.querySelector("#row-ai-close").addEventListener("click", () => setOpen(false));
    panel.querySelector("#row-ai-new").addEventListener("click", () => {
      currentConversation = null;
      messages.replaceChildren();
      welcome.hidden = false;
      input.value = "";
      resizeInput();
      input.focus();
    });
    panel.querySelectorAll("[data-prompt]").forEach(button => {
      button.addEventListener("click", () => {
        input.value = button.dataset.prompt || "";
        resizeInput();
        input.focus();
      });
    });

    input.addEventListener("input", resizeInput);
    input.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
      }
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (busy) return;
      const message = input.value.trim();
      if (!message) return;
      if (!window.ROW_APP?.getUser?.()) {
        setOpen(false);
        return;
      }
      busy = true;
      send.disabled = true;
      input.disabled = true;
      addMessage("user", message);
      input.value = "";
      resizeInput();
      const pending = addMessage("assistant", "Thinking…");
      pending.classList.add("is-pending");
      try {
        const result = await call({
          action: "chat_send",
          message,
          conversation_id: currentConversation
        });
        currentConversation = result.conversation_id;
        pending.querySelector(".row-ai-bubble").textContent = result.reply;
        pending.classList.remove("is-pending");
      } catch (error) {
        pending.querySelector(".row-ai-bubble").textContent = error.message;
        pending.classList.remove("is-pending", "is-assistant");
        pending.classList.add("is-error");
      } finally {
        busy = false;
        send.disabled = false;
        input.disabled = false;
        input.focus();
        scrollToLatest();
      }
    });

    const updateVisibility = () => {
      const signedIn = Boolean(window.ROW_APP?.getUser?.());
      launcher.hidden = !signedIn;
      if (!signedIn) setOpen(false);
    };
    updateVisibility();
    window.addEventListener("rowgg:auth-change", updateVisibility);
    if (window.ROW_APP?.sb?.auth) {
      window.ROW_APP.sb.auth.onAuthStateChange(() => {
        setTimeout(updateVisibility, 0);
      });
    }
  }

  window.initRowAIAdmin = async function () {
    const root = document.getElementById("cp-ai");
    if (!root || root.dataset.initialized === "true") return;
    root.dataset.initialized = "true";
    const provider = root.querySelector("#cp-ai-provider");
    const model = root.querySelector("#cp-ai-model");
    const enabled = root.querySelector("#cp-ai-enabled");
    const limit = root.querySelector("#cp-ai-limit");
    const status = root.querySelector("#cp-ai-status");
    const keyStatus = root.querySelector("#cp-ai-key-status");
    const save = root.querySelector("#cp-ai-save");
    const test = root.querySelector("#cp-ai-test");

    const showStatus = (message, kind = "") => {
      status.textContent = message;
      status.className = "row-ai-admin-status" + (kind ? " is-" + kind : "");
    };
    const renderKeys = keys => {
      keyStatus.replaceChildren();
      [["gemini","Gemini"],["deepseek","DeepSeek"],["openai","OpenAI"]].forEach(([key,label]) => {
        const chip = document.createElement("span");
        chip.className = "row-ai-key-chip " + (keys?.[key] ? "is-ready" : "is-missing");
        chip.textContent = label + ": " + (keys?.[key] ? "Key configured" : "Key missing");
        keyStatus.append(chip);
      });
    };
    const load = async () => {
      showStatus("Loading ROW AI settings…");
      try {
        const result = await call({ action: "admin_get_settings" });
        provider.value = result.settings.provider;
        model.value = result.settings.model;
        enabled.checked = result.settings.enabled;
        limit.value = result.settings.daily_message_limit;
        renderKeys(result.key_configured);
        showStatus(result.settings.enabled ? "Settings loaded · ROW AI is online." : "Settings loaded · ROW AI is currently disabled.", result.settings.enabled ? "success" : "error");
      } catch (error) {
        showStatus(error.message, "error");
      }
    };
    const values = () => ({
      provider: provider.value,
      model: model.value.trim(),
      enabled: enabled.checked,
      daily_message_limit: Number(limit.value)
    });

    save.addEventListener("click", async () => {
      save.disabled = true;
      showStatus("Saving settings…");
      try {
        const result = await call({ action: "admin_save_settings", ...values() });
        showStatus(result.message || "Settings saved.", "success");
        await load();
      } catch (error) {
        showStatus(error.message, "error");
      } finally { save.disabled = false; }
    });

    test.addEventListener("click", async () => {
      test.disabled = true;
      showStatus("Testing provider connection…");
      try {
        const result = await call({
          action: "admin_test_provider",
          provider: provider.value,
          model: model.value.trim()
        });
        showStatus("Connection successful · " + result.provider + " · " + result.model, "success");
      } catch (error) {
        showStatus(error.message, "error");
      } finally { test.disabled = false; }
    });

    provider.addEventListener("change", () => {
      const defaults = { gemini: "gemini-2.5-flash", deepseek: "deepseek-chat", openai: "gpt-4o-mini" };
      model.value = defaults[provider.value] || "";
    });
    await load();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountChat, { once: true });
  } else {
    mountChat();
  }
})();
