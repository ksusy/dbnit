export function installCommand(slugs: string[]): string {
  return "npx dbnit add " + slugs.join(" ");
}
