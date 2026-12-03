# Manual selections last for this shell until `runtime-use <runtime> project`.
typeset -gA little_runtime_overrides

function little-project-runtime-file {
  local dir=$PWD name
  while true; do
    for name in "$@"; do
      if [[ -f ${dir%/}/$name && -r ${dir%/}/$name ]]; then
        print -r -- "${dir%/}/$name"
        return 0
      fi
    done
    [[ $dir == / ]] && return 1
    dir=${dir:h}
  done
}

function little-select-runtime {
  setopt localoptions extendedglob
  local runtime=$1 version=$2
  version=${${version##[[:space:]]#}%%[[:space:]]#}
  case $runtime in
    node)
      (( $+functions[nvm] )) || { print -ru2 -- 'nvm is unavailable'; return 1; }
      if [[ $version == project ]]; then
        nvm use
      elif [[ $version == [[:alnum:]][[:alnum:]./_-]# || $version == 'lts/*' ]]; then
        nvm use "$version"
      else
        print -ru2 -- 'Expected a Node version or nvm alias'
        return 1
      fi
      ;;
    bun)
      (( $+functions[bunvm] )) || { print -ru2 -- 'BunVM is unavailable'; return 1; }
      version=${version#v}
      if [[ $version != [0-9]##.[0-9]##.[0-9]##([-+][[:alnum:].+-]##|) ]]; then
        print -ru2 -- 'Expected a Bun version such as 1.4.5'
        return 1
      fi
      [[ $(whence -p bun) == "$BUNVM_VERSIONS/bun-$version/bin/bun" ]] && return 0

      # Isolate BunVM's write to its default-version file and put the selected Bun first.
      local BUNVM_ETC
      BUNVM_ETC=$(mktemp -d) || return 1
      local -a previous_path=("${path[@]}")
      path=("${(@)path:#"$BUNVM_VERSIONS"/bun-*/bin}")
      local result=0
      bunvm use "$version" >/dev/null || result=$?
      rm -f -- "$BUNVM_ETC/current"
      rmdir -- "$BUNVM_ETC"
      (( result == 0 )) || path=("${previous_path[@]}")
      return $result
      ;;
    go)
      (( $+functions[gvm] )) || { print -ru2 -- 'GVM is unavailable'; return 1; }
      version=${version#go}
      if [[ $version != [0-9]##.[0-9]##(.[0-9]##|)((beta|rc)[0-9]##|) ]]; then
        print -ru2 -- 'Expected a Go version such as 1.27.4'
        return 1
      fi
      if [[ ! -x $GVM_ROOT/gos/go$version/bin/go || ! -r $GVM_ROOT/environments/go$version ]]; then
        print -ru2 -- "Go $version is unavailable in GVM. Run: gvm install go$version -B"
        return 1
      fi
      if [[ ${gvm_go_name:-} != go$version ]]; then
        gvm use "go$version" || return
      fi
      export GOTOOLCHAIN=local
      ;;
    rust)
      (( $+commands[rustup] )) || { print -ru2 -- 'rustup is unavailable'; return 1; }
      if [[ $version != [[:alnum:]][[:alnum:]._-]# ]]; then
        print -ru2 -- 'Expected a rustup toolchain such as stable or 1.99.1'
        return 1
      fi
      rustup run "$version" rustc --version >/dev/null || return
      export RUSTUP_TOOLCHAIN=$version
      ;;
  esac
}

function little-use-project-runtime {
  local version_file
  case $1 in
    node)
      little-project-runtime-file .nvmrc >/dev/null || return 0
      little-select-runtime node project
      ;;
    bun|go)
      version_file=$(little-project-runtime-file ".$1-version") || return 0
      little-select-runtime "$1" "$(<"$version_file")"
      ;;
    rust)
      little-project-runtime-file rust-toolchain rust-toolchain.toml >/dev/null || return 0
      (( $+commands[rustup] )) || { print -ru2 -- 'rustup is unavailable'; return 1; }
      # rustup reads the complete project toolchain file itself, including components and targets.
      RUSTUP_AUTO_INSTALL=0 rustup show active-toolchain
      ;;
  esac
}

function little-setup-use-project-versions {
  local runtime
  for runtime in node bun go rust; do
    [[ -n ${little_runtime_overrides[$runtime]:-} ]] && continue
    little-use-project-runtime "$runtime" >/dev/null || true
  done
  return 0
}

function runtime-use {
  if (( $# != 2 )) || [[ $1 != (node|bun|go|rust) ]]; then
    print -ru2 -- 'Usage: runtime-use <node|bun|go|rust> <version|project>'
    return 2
  fi
  if [[ $2 == project ]]; then
    unset "little_runtime_overrides[$1]"
    [[ $1 == rust ]] && unset RUSTUP_TOOLCHAIN
    little-use-project-runtime "$1"
  else
    little-select-runtime "$1" "$2" || return
    little_runtime_overrides[$1]=1
  fi
}

autoload -Uz add-zsh-hook
add-zsh-hook -d chpwd autoload_bunvm
add-zsh-hook chpwd little-setup-use-project-versions
little-setup-use-project-versions
