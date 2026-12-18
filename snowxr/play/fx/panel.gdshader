shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,depth_test_disabled,fog_disabled;
uniform sampler2D image:source_color,filter_linear_mipmap;
uniform float alpha=1.;
void fragment(){
 vec4 tex=texture(image,UV);
 ALBEDO=tex.rgb;
 ALPHA=alpha*tex.a;
}
