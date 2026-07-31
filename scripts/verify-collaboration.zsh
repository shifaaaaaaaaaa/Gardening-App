#!/bin/zsh
set -euo pipefail

script_dir="${0:A:h}"

read "account_a_email?Garden owner account email: "
read -s "account_a_password?Garden owner password (hidden): "
print
read "account_b_email?Collaborator account email: "
read -s "account_b_password?Collaborator password (hidden): "
print

printf '%s\n' "$account_a_email" "$account_a_password" "$account_b_email" "$account_b_password" \
  | node "$script_dir/verify-collaboration.mjs"

unset account_a_email account_a_password account_b_email account_b_password
