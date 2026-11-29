// Some browser security extensions annotate server-rendered elements before
// React starts. Remove only this foreign attribute before hydration; leave
// application attributes and React's mismatch reporting intact.
document.querySelectorAll("[bis_skin_checked]").forEach((element) => {
  element.removeAttribute("bis_skin_checked");
});
