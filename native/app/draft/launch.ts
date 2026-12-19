// Launch scope only. Changing these source flags requires a new build.
// Keep future sports off the public lobby and out of direct route access.
export const launchModes={basketball:true,dynasty:true,football:false,college:false} as const;
export const lobbyTabs=["play","quiz","rewards","profile"] as const;
export type LobbyTab=typeof lobbyTabs[number];
