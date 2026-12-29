function Set-DuskSidebar($config) {
    $config.byWidget['@dusk/sidebar']=@{enabled=$true}
    $config.byWidget['@seelen/weg'].hideMode='Always'
    if (!$config.monitorsV3.Count) { throw 'No saved displays. Start Seelen first.' }
    foreach ($display in $config.monitorsV3.Values) {
        if (!$display.byWidget) { $display.byWidget=@{} }
        if (!$display.byWidget['@seelen/weg']) { $display.byWidget['@seelen/weg']=@{} }
        $display.byWidget['@seelen/weg'].enabled=$false
    }
}
