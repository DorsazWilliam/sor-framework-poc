package sor

import (
	"github.com/DorsazWilliam/sor-framework-poc/kernel"
	"github.com/DorsazWilliam/sor-framework-poc/modules/accounting"
	"github.com/DorsazWilliam/sor-framework-poc/modules/base"
	"github.com/DorsazWilliam/sor-framework-poc/modules/billing"
	"github.com/DorsazWilliam/sor-framework-poc/modules/time"
)

// Modules are the domain modules of the build in schema order; the kernel's Core comes before them.
var Modules = []kernel.Module{base.Module, time.Module, billing.Module, accounting.Module}
