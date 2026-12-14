.PHONY: help serve check clean

PORT ?= 8080
PYTHON ?= python3

help:
	@printf "Available targets:\n"
	@printf "  make serve       Start a local webserver on http://127.0.0.1:%s\n" "$(PORT)"
	@printf "  make check       Check JavaScript, navigation, links and assets\n"
	@printf "  make clean       Remove local browser/test artifacts\n"
	@printf "\nOptions:\n"
	@printf "  PORT=3000        Override the default server port\n"

serve:
	@printf "Serving http://127.0.0.1:%s\n" "$(PORT)"
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1

check:
	node --check theme-init.js
	@for file in site.js scripts/*.js; do \
		echo "Checking $$file"; \
		node --input-type=module --check < "$$file" || exit 1; \
	done
	$(PYTHON) tests/check_site.py

clean:
	rm -rf .playwright-cli output
