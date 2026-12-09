import { App as AntdApp } from "antd";
import { AntdProvider } from "@/app/providers/AntdProvider";
import { Shell } from "@/app/Shell";
import { AuthorizePage } from "@/pages/oauth/AuthorizePage";

function isAuthorizeRoute(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.replace(/\/+$/, "");
  return path === "/oauth/authorize";
}

/** 根组件：授权页独立成页，其余走控制台壳。 */
export function App() {
  return (
    <AntdProvider>
      <AntdApp>
        {isAuthorizeRoute() ? <AuthorizePage /> : <Shell />}
      </AntdApp>
    </AntdProvider>
  );
}
