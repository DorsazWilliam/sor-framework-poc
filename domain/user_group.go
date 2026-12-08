package domain

import "github.com/DorsazWilliam/sor-framework-poc/kernel"

var _ = kernel.Declare(func(r *kernel.Registry) {
	md := []kernel.TableOpt{kernel.Read("master_data"), kernel.Write("master_data")}
	r.Table("user_group", append(md, kernel.Group("master_data"), kernel.Icon("people-team"))...)
	r.Table("user_group_member", append(md, kernel.ChildOf("user_group", "user_group_id"), kernel.Label("user_id"))...)
	r.Table("user_group_permission", append(md, kernel.ChildOf("user_group", "user_group_id"), kernel.Label("permission"))...)
})
