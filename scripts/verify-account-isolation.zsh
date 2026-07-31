#!/bin/zsh
set -euo pipefail

script_dir="${0:A:h}"

read "account_a_email?First account email: "
read -s "account_a_password?First account password (hidden): "
print
read "account_b_email?Second account email: "
read -s "account_b_password?Second account password (hidden): "
print

printf '%s\n' "$account_a_email" "$account_a_password" "$account_b_email" "$account_b_password" \
  | node "$script_dir/verify-account-isolation.mjs"

unset account_a_email account_a_password account_b_email account_b_password
