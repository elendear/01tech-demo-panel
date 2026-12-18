export async function login(p) {
  await p.locator("#login-email").fill("igor@example.com");
  await p.locator("#login-password").fill("Demo-4821");
  await p.getByRole("button", { name: "Войти", exact: true }).click();
  await p.locator("tbody").waitFor();
}
