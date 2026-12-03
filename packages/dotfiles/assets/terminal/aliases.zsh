# little.setup aliases
(( $+commands[eza] )) && {
  alias ls='eza --icons --group-directories-first'
  alias l='eza -la --icons --git'
  alias ll='eza -lah --icons --git --group-directories-first'
  alias lt='eza --tree --level=2 --icons=auto'
}
(( $+commands[bat] )) && alias cat='bat --paging=never --style=plain'
alias v='nvim' vim='nvim'
alias g='git' gs='git status -sb' gl='git ls' gp='git push' gpl='git pull'
alias lg='lazygit'
alias reload='exec zsh'
alias ..='cd ..' ...='cd ../..'
mkcd() { mkdir -p "$1" && cd "$1"; }
