------------------------------------------------------------------------------
-- MEM Smart Date - dynamic action plug-in for Oracle APEX.
-- Lets users type a date in plain language in a date item: "tomorrow",
-- "+3d", "next friday", "end of month", "15 mars", "dans 2 semaines"...
-- Parsing happens in the browser: no AI, no server call, no data leaves.
------------------------------------------------------------------------------
procedure mem_smart_date_render (
    p_dynamic_action in            apex_plugin.t_dynamic_action,
    p_plugin         in            apex_plugin.t_plugin,
    p_param          in            apex_plugin.t_dynamic_action_render_param,
    p_result         in out nocopy apex_plugin.t_dynamic_action_render_result )
is
    l_lang varchar2(10) := lower( trim( p_dynamic_action.attributes.get_varchar2( 'language' ) ) );
begin
    p_result.function_name := 'memSmartDateInit';
    p_result.function_param.open_object;
    p_result.function_param.put( 'language',
        case
            when l_lang in ( 'en', 'fr' ) then l_lang
            when lower( substr( apex_util.get_session_lang, 1, 2 ) ) = 'fr' then 'fr'
            else 'en'
        end );
    p_result.function_param.put( 'preview',
        nvl( p_dynamic_action.attributes.get_varchar2( 'preview' ), 'Y' ) = 'Y' );
    -- affected elements: item names, or a jQuery selector
    if p_dynamic_action.affected_elements_type = 'JQUERY_SELECTOR' then
        p_result.function_param.put( 'selector', p_dynamic_action.affected_elements );
    else
        p_result.function_param.put( 'items', p_dynamic_action.affected_elements );
    end if;
    p_result.function_param.close_object;
end mem_smart_date_render;
