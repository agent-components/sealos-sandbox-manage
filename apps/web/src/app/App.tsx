import { App as AntdApp } from "antd";
import { AntdProvider } from "@/app/providers/AntdProvider";
import { Shell } from "@/app/Shell";

/** 根组件：只挂 Provider 与应用壳。 */
export function App() {
  return (
    <AntdProvider>
      <AntdApp>
        <Shell />
      </AntdApp>
    </AntdProvider>
  );
}
