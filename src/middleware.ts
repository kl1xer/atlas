export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/projects/:path*",
    "/analytics/:path*",
    "/settings/:path*",
    "/employees/:path*",
    "/chat/:path*",
    "/activity/:path*",
    "/finance/:path*",
    "/clients/:path*",
    "/calendar/:path*",
    "/ai/:path*",
  ],
};
