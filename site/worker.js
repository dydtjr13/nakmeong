// www.fishcozy.com → https://fishcozy.com (검색 중복 방지). 그 외는 정적 파일을 그대로 보여요.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.fishcozy.com") {
      url.hostname = "fishcozy.com";
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
