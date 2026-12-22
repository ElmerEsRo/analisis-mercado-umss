declare module "jstat" {
  const jstat: { chisquare: { cdf: (value: number, df: number) => number } };
  export default jstat;
}
