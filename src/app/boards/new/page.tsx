import { SlackDemoWorkspaceOnboarding } from "@/components/boards/slack-demo-workspace-onboarding";
import { AppShell } from "@/components/layout/app-shell";
import { getSlackDemoEnv } from "@/lib/env";

export default function NewBoardPage() {
  const slackDemo = getSlackDemoEnv();

  return (
    <AppShell>
      <SlackDemoWorkspaceOnboarding
        teamId={slackDemo.SLACK_DEMO_TEAM_ID}
        channelId={slackDemo.SLACK_DEMO_CHANNEL_ID}
      />
    </AppShell>
  );
}
