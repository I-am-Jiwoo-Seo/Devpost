import { createCivicAuthPlugin } from "@civic/auth/nextjs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

const civicClientId =
  process.env.CIVIC_AUTH_CLIENT_ID ?? process.env.NEXT_PUBLIC_CIVIC_CLIENT_ID;

export default civicClientId
  ? createCivicAuthPlugin({
      clientId: civicClientId,
      loginUrl: "/boards",
      loginSuccessUrl: "/boards",
      logoutUrl: "/boards",
    })(nextConfig)
  : nextConfig;
