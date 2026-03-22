update public.workspace_context
set permission_policy = jsonb_set(permission_policy, '{agentPermissions,suggestOnlyMode}', 'false'::jsonb)
where coalesce((permission_policy->'channelPermissions'->>'canReadMessages')::boolean, false) = true
  and coalesce((permission_policy->'channelPermissions'->>'canSendMessages')::boolean, false) = true
  and coalesce((permission_policy->'channelPermissions'->>'canDraftMessages')::boolean, false) = true
  and coalesce((permission_policy->'channelPermissions'->>'canAccessHistory')::boolean, false) = true
  and coalesce((permission_policy->'productivityPermissions'->>'canCreateCalendarEvents')::boolean, false) = true
  and coalesce((permission_policy->'productivityPermissions'->>'canDraftEmails')::boolean, false) = true
  and coalesce((permission_policy->'productivityPermissions'->>'canSendEmails')::boolean, false) = true
  and coalesce((permission_policy->'productivityPermissions'->>'canCreateMeetingRequests')::boolean, false) = true
  and coalesce((permission_policy->'agentPermissions'->>'canUseExternalTools')::boolean, false) = true
  and coalesce((permission_policy->'agentPermissions'->>'canExecuteActionsDirectly')::boolean, false) = true
  and coalesce((permission_policy->'agentPermissions'->>'suggestOnlyMode')::boolean, false) = true;
