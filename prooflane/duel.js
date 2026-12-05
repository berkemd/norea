(function () {
  const open = document.getElementById("open");
  // Older invitations store the same fields in the query.
  const parameters = new URLSearchParams(location.hash ? location.hash.slice(1) : location.search);
  const seed = (parameters.get("seed") || "").toLowerCase();
  if (!/^[0-9a-z]{1,16}$/.test(seed)) {
    open.style.display = "none";
    return;
  }

  const invite = new URL("prooflane://duel");
  invite.searchParams.set("seed", seed);
  const score = parameters.get("score");
  const seconds = parameters.get("time");
  const validScore = /^\d{1,2}$/.test(score || "") && Number(score) <= 10;
  const validTime = /^\d{1,5}$/.test(seconds || "");
  if (validScore) invite.searchParams.set("score", score);
  if (validTime) invite.searchParams.set("time", seconds);
  open.href = invite.href;

  if (validScore) {
    const time = validTime ? " in " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : "";
    document.getElementById("line").textContent = "Your friend scored " + score + "/10" + time + ". Can you beat it?";
  }
})();
