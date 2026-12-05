# shellcheck shell=bash
# Claude Code sources this file before each Bash command, in bash or in zsh. The SessionStart hook
# in `.agents/settings.json` adds the file to `$CLAUDE_ENV_FILE`.
#
# The shell of an agent is not interactive, so `mise activate` in a shell profile does not run
# there. This file runs the command that `mise activate` runs before each prompt. The agent then
# gets the tools at the versions in `mise.toml`, and the `[env]` of the repository, in the
# directory of each command (https://mise.jdx.dev/agents.html).
#
# The file does nothing when mise is not installed. It must not call `exit` or `return`, and it
# must not change a shell option, because the command of the agent runs in the same shell.

if command -v mise >/dev/null 2>&1; then
  __baseline_mise=mise
elif [ -x "$HOME/.local/bin/mise" ]; then
  # The mise installer puts mise here, and this directory is not always on PATH.
  __baseline_mise="$HOME/.local/bin/mise"
else
  __baseline_mise=""
fi

if [ -n "$__baseline_mise" ]; then
  if [ -n "${ZSH_VERSION:-}" ]; then
    # In zsh, the output also registers the completions of some tools. That part can print an
    # error in a shell that is not interactive, so the output of `eval` to stderr is hidden. A
    # warning of mise itself stays visible, because the shell runs mise before the redirect.
    eval "$("$__baseline_mise" hook-env -s zsh)" 2>/dev/null
  else
    eval "$("$__baseline_mise" hook-env -s bash)"
  fi
fi

unset __baseline_mise
