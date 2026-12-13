// Vite turns an import with ?inline into a base64 data: URL.
declare module "*.woff2?inline" {
  const src: string;
  export default src;
}

// And ?raw into the file's text.
declare module "*.css?raw" {
  const css: string;
  export default css;
}
