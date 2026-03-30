update public.workspace_context
set permission_policy = jsonb_build_object(
  'provider', 'civic',
  'mcpUrl', coalesce(permission_policy->'mcpUrl', 'null'::jsonb),
  'channelPermissions', jsonb_build_object(
    'canReadMessages', true,
    'canSendMessages', true,
    'canDraftMessages', true,
    'canAccessHistory', true
  ),
  'productivityPermissions', jsonb_build_object(
    'canCreateCalendarEvents', true,
    'canDraftEmails', true,
    'canSendEmails', true,
    'canCreateMeetingRequests', true
  ),
  'agentPermissions', jsonb_build_object(
    'canUseExternalTools', true,
    'canExecuteActionsDirectly', true,
    'suggestOnlyMode', false
  )
)
where permission_policy is null
   or permission_policy = '{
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

alter table if exists public.workspace_context
  alter column permission_policy set default '{
    "provider": "civic",
    "mcpUrl": null,
    "channelPermissions": {
      "canReadMessages": true,
      "canSendMessages": true,
      "canDraftMessages": true,
      "canAccessHistory": true
    },
    "productivityPermissions": {
      "canCreateCalendarEvents": true,
      "canDraftEmails": true,
      "canSendEmails": true,
      "canCreateMeetingRequests": true
    },
    "agentPermissions": {
      "canUseExternalTools": true,
      "canExecuteActionsDirectly": true,
      "suggestOnlyMode": false
    }
  }'::jsonb;
