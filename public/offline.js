// Read only the last published public contact snapshot stored by this browser.
try {
  const data = JSON.parse(localStorage.getItem("portfolio-offline") || "null");
  if (data) {
    const { profile, projects, experience } = data;
    const text = (selector, value) => {
      document.querySelector(selector).textContent = value;
    };
    text("h1", profile.name);
    text("#bio", profile.bio);
    text("#work", "Projects · " + projects.join(", "));
    text("#roles", "Experience · " + experience.join(", "));
    const mail = document.querySelector("#email");
    if (/^[^?&#%\s]+@[^?&#%\s]+$/.test(profile.email)) mail.href = "mailto:" + profile.email;
    const card = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "FN:" + profile.name,
      "EMAIL:" + profile.email,
      "END:VCARD",
      "",
    ].join("\r\n");
    document.querySelector("#card").href = "data:text/vcard;charset=utf-8," + encodeURIComponent(card);
  }
} catch {}
