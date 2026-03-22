alter table if exists public.workspace_context
  add column if not exists permission_policy jsonb not null default '{
    "provider": "civic",
    "mcpUrl": null,
    "channelPermissions": {
      "canReadMessages": true,
      "canSendMessages": false,
      "canDraftMessages": true,
      "canAccessHistory": true
    },
    "productivityPermissions": {
      "canCreateCalendarEvents": false,
      "canDraftEmails": false,
      "canSendEmails": false,
      "canCreateMeetingRequests": true
    },
    "agentPermissions": {
      "canUseExternalTools": false,
      "canExecuteActionsDirectly": false,
      "suggestOnlyMode": true
    }
  }'::jsonb;

update public.workspace_context
set permission_policy = '{
  "provider": "civic",
  "mcpUrl": null,
  "channelPermissions": {
    "canReadMessages": true,
    "canSendMessages": false,
    "canDraftMessages": true,
    "canAccessHistory": true
  },
  "productivityPermissions": {
    "canCreateCalendarEvents": false,
    "canDraftEmails": false,
    "canSendEmails": false,
    "canCreateMeetingRequests": true
  },
  "agentPermissions": {
    "canUseExternalTools": false,
    "canExecuteActionsDirectly": false,
    "suggestOnlyMode": true
  }
}'::jsonb
where permission_policy is null;
