# Claude Directory publisher checklist

[Publisher portal](https://claude.ai/directory/manage) · [Privacy policy](https://www.uxe.fyi/agent-skills/privacy) · [Permissions](../SECURITY.md)

As checked on 24 December 2026, the publisher is Community. The paid-plan requirement is met. Domain proof is outstanding. Verification applies to the publisher. Each plugin still needs its own directory validation and review.

## One organization request

1. Confirm the legal publisher name and its relationship to uxe.fyi. The site should identify that publisher accurately. Confirm the organization selected in Claude before claiming a domain.
2. In [Help and appeals](https://claude.ai/directory/manage/help), select **Prove a domain**. For uxe.fyi, add only the TXT record the portal supplies at the authoritative DNS provider. Preserve existing records. Do not commit verification values.
3. Confirm the proof in the portal. Select **Request verified** and provide the matching legal name and website. Anthropic reviews these details and the previous 12 months of listing removals and upheld rejections. A proven domain alone does not guarantee approval.

## Per-plugin checks

Submit the public repository https://github.com/sidhanshumonga/uxe-skills with the folder below. Validate the merged main branch. Claude Directory preflight on commit `5585333` returned the following results. Every plugin supplied a recognized icon. The portal reports that Claude Code ignores the icon field at runtime. Validation is not approval.

| Folder | Component | Review notes |
| --- | --- | --- |
| plugins/ui-haptics | Markdown guidance | Passed with the new icon. Review the policy and publisher attestations before submitting. |
| plugins/ui-feel | Node and Chrome audit | Community validation blocked scripts and flagged possible credential use. Inspect the current diagnostic and supply evidence before appealing. |
| plugins/ui-motion | Linter, hook, browser checks and snippets | Blocked on hooks, scripts and the network manifest field. Also flagged possible credential use, catalog inspection and lint script analysis. |
| plugins/ui-a11y | Linter and hook | Blocked on hooks and scripts. Also flagged static analysis of the lint script. |
| plugins/ui-forms | Linter and hook | Blocked on hooks and scripts. Also flagged static analysis of the lint script. |
| plugins/ui-copy | Local linter | Blocked on script type. Review selected-file access. |
| plugins/ui-states | Local scanner | Blocked on script type. Review selected-file access. |
| plugins/ui-optimistic | Local scanner | Blocked on script type. Review selected-file access. |

The seven code-bearing plugins contain files the Community validator restricts. Verification alone does not clear the additional refusal findings on ui-feel, ui-motion, ui-forms and ui-a11y. Investigate these against the [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist) and seek human review if an automated finding is inaccurate. Do not strip or rename scripts to get through validation.

## Before saving or submitting

- Check the policy link is live, confirm contact details and review data handling for each plugin. ui-feel and ui-motion now use standard Chrome locations. For a custom binary, replace CHROME_PATH with an explicit --chrome <path>. Review the actual flagged file and any other findings before making a credential declaration.
- Preview each icon before the first save. The portal warns that later changes may not update the listing icon. Keep automatic publication off unless the publisher explicitly opts in.
- Review the [Software Directory Terms](https://support.claude.com/articles/13145338-anthropic-software-directory-terms) and [Directory Policy](https://support.claude.com/articles/13145358-anthropic-software-directory-policy) before attesting on behalf of the publisher.
- Check existing submissions before starting another one. Follow [Anthropic’s publishing guide](https://claude.com/docs/directory/publish) for current requirements.

## Follow-up on the four executable plugins

Directory preflight on `b59fc31` cleared the unsupported network field and oversized catalog findings for ui-motion. The complete website export now lives at the repository root. Installations still include the individual snippets and Markdown index.

- All four still require Verified status for their scripts. ui-motion, ui-forms and ui-a11y also require it for command hooks. Their Node hooks still trigger a refusal warning under the [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist). Keep the checks available to existing users. Include the hook commands and the results of `node --test tests/directory.test.mjs` when requesting review.
- ui-feel and ui-motion each still have a credential warning pointing at `.claude-plugin/plugin.json`. Neither manifest declares a credential. Both browser tools launch a local Chrome process. The warning persisted after removing environment-based browser discovery. Ask Anthropic which operation triggered the finding before making an attestation.
- Rerun validation after merge. Publisher verification alone does not resolve refusal warnings.
