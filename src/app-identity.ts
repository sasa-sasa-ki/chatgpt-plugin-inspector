/** App technical ID の共有が直接ツール露出に与える影響を分類する。 */
export interface AppIdentity {
  pluginName: string;
  appId: string;
}
export interface AppIdentityReport {
  pluginName: string;
  appId: string;
  reuseDetected: boolean;
  reusedBy: string[];
  state: "shared-app" | "unique-unverified" | "invalid";
  directlyExposed: "unconfirmed";
  nextAction: string;
}

const validId = /^(?:asdk_app_|asdk_app_sites_)[A-Za-z0-9_]+$/u;

export const inspectAppIdentity = (
  target: AppIdentity,
  otherApps: AppIdentity[],
): AppIdentityReport => {
  const duplicateNames = otherApps
    .filter(entry => entry.pluginName !== target.pluginName && entry.appId === target.appId)
    .map(entry => entry.pluginName)
    .sort();

  if (!validId.test(target.appId)) {
    return {
      ...target, reuseDetected: duplicateNames.length > 0, reusedBy: duplicateNames,
      state: "invalid", directlyExposed: "unconfirmed",
      nextAction: "登録済みAppの正しいtechnical IDを確認してください。",
    };
  }
  if (duplicateNames.length > 0) {
    return {
      ...target, reuseDetected: true, reusedBy: duplicateNames,
      state: "shared-app", directlyExposed: "unconfirmed",
      nextAction: "Plugin Inspector専用のregistered ASDK App identityを取得し、.app.jsonを再bindingしてください。",
    };
  }
  return {
    ...target, reuseDetected: false, reusedBy: [],
    state: "unique-unverified", directlyExposed: "unconfirmed",
    nextAction: "IDが専用であることだけでは直接露出は証明できません。App登録先MCPとChatGPTでinspector.statusを直接実行して確認してください。",
  };
};
