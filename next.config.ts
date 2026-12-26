export default {
  devIndicators: false,
  async redirects() {
    return [{ source: "/studio", destination: "/demo", permanent: false }];
  },
};
