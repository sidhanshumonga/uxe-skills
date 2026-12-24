# Claude Directory publisher checklist

[Publisher portal](https://claude.ai/directory/manage) · [Privacy policy](https://www.uxe.fyi/agent-skills/privacy) · [Permissions](../SECURITY.md)

As checked on 24 December 2026, the publisher is Community. The paid-plan requirement is met. Domain proof is outstanding. Verification applies to the publisher. Each plugin still needs its own directory validation and review.

## One organization request

1. Confirm the legal publisher name and its relationship to uxe.fyi. The site should identify that publisher accurately. Confirm the organization selected in Claude before claiming a domain.
2. In [Help and appeals](https://claude.ai/directory/manage/help), select **Prove a domain**. For uxe.fyi, add only the TXT record the portal supplies at the authoritative DNS provider. Preserve existing records. Do not commit verification values.
3. Confirm the proof in the portal. Select **Request verified** and provide the matching legal name and website. Anthropic reviews these details and the previous 12 months of listing removals and upheld rejections. A proven domain alone does not guarantee approval.

## Per-plugin checks

Submit the public repository https://github.com/sidhanshumonga/uxe-skills with the folder below. Validate the merged main branch. The following describes source contents and preflight evidence, not approvals.

| Folder | Component | Review notes |
| --- | --- | --- |
| plugins/ui-haptics | Markdown guidance | Passed source validation before the icon change. Revalidate the new icon. |
| plugins/ui-feel | Node and Chrome audit | Community validation blocked scripts and flagged possible credential use. Inspect the current diagnostic and supply evidence before appealing. |
| plugins/ui-motion | Linter, hook, browser checks and snippets | Review executable and snippet file types after organization verification. |
| plugins/ui-a11y | Linter and hook | Disclose edited-file access. |
| plugins/ui-forms | Linter and hook | Disclose edited-file access. |
| plugins/ui-copy | Local linter | Review selected-file access. |
| plugins/ui-states | Local scanner | Review selected-file access. |
| plugins/ui-optimistic | Local scanner | Review selected-file access. |

The seven code-bearing plugins contain files the Community validator restricts. Only ui-feel and ui-haptics were individually preflighted before these changes. Do not strip or rename scripts to get through validation.

## Before saving or submitting

- Check the policy link is live, confirm contact details and review data handling for each plugin. The ui-feel checker reads CHROME_PATH and LOCALAPPDATA to locate Chrome. Review the actual flagged file and any other findings before making a credential declaration.
- Preview each icon before the first save. The portal warns that later changes may not update the listing icon. Keep automatic publication off unless the publisher explicitly opts in.
- Review the [Software Directory Terms](https://support.claude.com/articles/13145338-anthropic-software-directory-terms) and [Directory Policy](https://support.claude.com/articles/13145358-anthropic-software-directory-policy) before attesting on behalf of the publisher.
- Check existing submissions before starting another one. Follow [Anthropic’s publishing guide](https://claude.com/docs/directory/publish) for current requirements.
