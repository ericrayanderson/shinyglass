
#  ------------------------------------------------------------------------
#
# Title : RATP validations - Server
#    By : Philippine
#  Date : 2018-08-07
#  Adapted by shinyglass on 2026-12-23 for local routes, optional street layers and filtered stops.
#    
#  ------------------------------------------------------------------------



function(input, output) {
  
  daily <- reactive({
    line <- req(input$choix_ligne)
    days <- input$type_jour
    if (!length(days)) days <- unique(validation$CAT_JOUR2)
    records <- validation[validation$CAT_JOUR2 %in% days, ]
    if (line == "ALL") return(records)
    selected <- lignes_metro$ID_ARRET[lignes_metro$LIGNE == line]
    records[records$ID_ARRET %in% selected, ]
  })

  totals <- reactive({
    daily() %>%
      group_by(ID_ARRET) %>%
      summarise(NOM_ARRET = first(NOM_ARRET), total = sum(NB_VALD), .groups = "drop") %>%
      inner_join(station_locations, by = "ID_ARRET") %>%
      arrange(desc(total))
  })

  number <- function(x) format(round(x), big.mark = " ", scientific = FALSE)

  output$bigger_station <- renderValueBox({
    valueBox(str_to_title(totals()$NOM_ARRET[[1]]),
             "station la plus fréquentée", icon("map-marker"), color = "navy")
  })
  output$n_validation <- renderValueBox({
    valueBox(number(sum(totals()$total)), "validations", icon("ticket"), color = "navy")
  })
  output$indic_validation <- renderValueBox({
    valueBox(number(mean(daily()$NB_VALD)), "validations par jour et par station",
             icon("sun"), color = "navy")
  })
  output$indic_validation2 <- renderValueBox({
    valueBox(number(mean(daily()$NB_VALD) / 1440), "validations par minute et par station",
             icon("clock"), color = "navy")
  })

  output$map_note <- renderUI({
    route <- req(input$choix_ligne)
    if (route == "ALL") {
      "La taille des stations indique le nombre de validations. Les correspondances sont en vert foncé."
    } else if (!route %in% plan_metro$indice_lig) {
      "Le tracé de cette ligne est indisponible. Seules les stations sont affichées."
    } else {
      "Les chiffres incluent toutes les entrées dans les stations de cette ligne."
    }
  })

  # Show local routes immediately. The historic CARTO provider now returns
  # an API key notice. Only contact a tile provider on explicit selection.
  streets <- function(map, provider) {
    if (identical(provider, "osm")) {
      addTiles(map, group = "streets")
    } else if (identical(provider, "esri")) {
      addProviderTiles(map, providers$Esri.WorldStreetMap, group = "streets")
    } else map
  }

  observeEvent(input$basemap, {
    leafletProxy("carte") %>%
      clearGroup("streets") %>%
      streets(input$basemap)
  }, ignoreInit = TRUE)

  output$carte <- renderLeaflet({
    line <- req(input$choix_ligne)
    stations <- totals()
    tracks <- plan_metro
    if (line != "ALL") {
      tracks <- filter(tracks, indice_lig == line)
      stations$fill <- colligne()
    }
    stations$rad <- rescale(stations$total, to = c(2, 17))
    map <- leaflet(stations, options = leafletOptions(zoomControl = FALSE)) %>%
      streets(isolate(input$basemap)) %>%
      fitBounds(min(stations$stop_lon), min(stations$stop_lat),
                max(stations$stop_lon), max(stations$stop_lat))
    if (nrow(tracks)) {
      map <- addPolylines(map, data = tracks, color = ~hexcolor, weight = 2, opacity = 1)
    }
    map %>%
      addCircleMarkers(
        lng = ~stop_lon, lat = ~stop_lat, label = ~NOM_ARRET, group = "stations",
        popup = ~paste0(htmltools::htmlEscape(NOM_ARRET), "<br/>", "Validations en 2017 ",
                        format(total, big.mark = " ", scientific = FALSE),
                        "<br/>", "Ligne(s) ", routes),
        radius = ~rad, color = "white", weight = 1, opacity = 1,
        fillColor = ~fill, fillOpacity = 1
      ) %>%
      addSearchFeatures("stations", searchFeaturesOptions(
        position = "topright", textPlaceholder = "Station", textErr = "Station introuvable",
        textCancel = "Annuler", openPopup = TRUE, zoom = 15
      )) %>%
      addResetMapButton()
  })

  # couleur graphique reactive et icone de section infoligne -------------------------
  colligne <- reactive({
    if (input$choix_ligne == "ALL"){
      col <- "#18bc9c"
    } else {
      col <- couleur_ligne$code_hexa[couleur_ligne$LIGNE == input$choix_ligne]
    }
    return(col)
  })
  
  
  # section info ligne ------------------------------------------------------
  output$info_ligne <- renderUI({
    if(input$choix_ligne == "ALL"){
      tags$div(
        box_icon(
          list(icon = "calendar", col = colligne(),
               text = paste("Ouverture de la premi\u00e8re ligne en ", info_ligne$annee_ouv[info_ligne$LIGNE == input$choix_ligne])
          ),
          list(icon = "code-fork", col = colligne(),
               text = paste("16 lignes")
          ), 
          list(icon = "map-marker", col = colligne(),
               text = paste(info_ligne$n_station[info_ligne$LIGNE == input$choix_ligne], " stations")
          ),
          list(icon = "clock", col = colligne(),
               text = paste("Temps de parcours moyen d\'une ligne : ", info_ligne$tps_parcours[info_ligne$LIGNE == input$choix_ligne], "minutes" )
          ),
          list(icon = "long-arrow-right", col = colligne(),
               text = paste(info_ligne$longueur[info_ligne$LIGNE == input$choix_ligne], "km de longueur")
          ),
          list(icon = "arrows-h", col = colligne(),
               text = paste("Distance moyenne entre 2 stations : ", info_ligne$dist_moy_arret[info_ligne$LIGNE == input$choix_ligne], "m\u00e8tres" )
          ),
          list(icon = "male", col = colligne(),
               text = paste("Temps de marche moyen entre 2 arr\u00eats : ", info_ligne$tps_marche_2_arret[info_ligne$LIGNE == input$choix_ligne], " minutes")
          ),
          list(icon = "subway", col = colligne(),
               text = paste("M\u00e9tro automatique : ", info_ligne$auto[info_ligne$LIGNE == input$choix_ligne])
          ),
          list(icon = "subway", col = colligne(),
               text = paste(info_ligne$nb_rames[info_ligne$LIGNE == input$choix_ligne], "rames de m\u00e9tro")
          ),                   
          list(icon = "home", col = colligne(),
               text = paste(info_ligne$nb_commune_desservi[info_ligne$LIGNE == input$choix_ligne], "communes desservies")
          ),
          list(icon = "hand-pointer", col = colligne(),
               text = paste("Arrondissement majoritairement desservi : ", info_ligne$arrdsmt_pcpal[info_ligne$LIGNE == input$choix_ligne])
          )
        )
      )
    } else {
      tags$div(
        box_icon(
          list(icon = "map-marker", col = colligne(),
               text = paste(info_ligne$n_station[info_ligne$LIGNE == input$choix_ligne], " stations")
          ),
          list(icon = "subway", col = colligne(),
               text = paste("M\u00e9tro automatique : ", info_ligne$auto[info_ligne$LIGNE == input$choix_ligne])
          ),
          list(icon = "calendar", col = colligne(),
               text = paste("Ouverture de la ligne en ", info_ligne$annee_ouv[info_ligne$LIGNE == input$choix_ligne])
          ),
          list(icon = "clock", col = colligne(),
               text = paste("Ligne parcouru en ", info_ligne$tps_parcours[info_ligne$LIGNE == input$choix_ligne], "minutes" )
          ),
          list(icon = "arrows-h", col = colligne(),
               text = paste("Distance moyenne entre 2 stations : ", info_ligne$dist_moy_arret[info_ligne$LIGNE == input$choix_ligne], "m\u00e8tres" )
          ),
          list(icon = "long-arrow-right", col = colligne(),
               text = paste(info_ligne$longueur[info_ligne$LIGNE == input$choix_ligne], "km de longueur")
          ),
          list(icon = "arrows-alt", col = colligne(),
               text = paste(info_ligne$n_corresp[info_ligne$LIGNE == input$choix_ligne], "correspondances sur la ligne")
          ), 
          list(icon = "subway", col = colligne(),
               text = paste(info_ligne$nb_rames[info_ligne$LIGNE == input$choix_ligne], "rames de m\u00e9tro")
          ),                   
          list(icon = "male", col = colligne(),
               text = paste(info_ligne$tps_marche_2_arret[info_ligne$LIGNE == input$choix_ligne], " minutes de temps de marche moyen entre 2 arr\u00eats")
          ),
          list(icon = "home", col = colligne(),
               text = paste(info_ligne$nb_commune_desservi[info_ligne$LIGNE == input$choix_ligne], "communes desservies")
          ),
          list(icon = "hand-pointer", col = colligne(),
               text = paste("Arrondissement(s) majoritairement desservi : ", info_ligne$arrdsmt_pcpal[info_ligne$LIGNE == input$choix_ligne])
          )
        )
      )
    }
  })
  
  
  
  # fonction reactive pour graph profil horaire ---------------------------
  
  ss_tbl_profil_hor <- reactive({
    if(input$choix_ligne == "ALL"){                   # ALL 
      
      
      if(input$type_valeur_horaire == TRUE){          # ALL NB
        ss_tbl <- profil_horaire_global %>%
          select(TRNC_HORR, type_jour, NB_VALD) %>% 
          rename(VALD = NB_VALD)
        return(ss_tbl)
      } else {                                        # ALL PCT
        ss_tbl <- profil_horaire_global %>%
          select(TRNC_HORR, type_jour, PCT_VALD) %>% 
          rename(VALD = PCT_VALD)
        return(ss_tbl)      
      }
      
      
    } else {                                           # LIGNE
      
      
      if(input$type_valeur_horaire == TRUE){           # LIGNE NB
        ss_tbl <- profil_horaire_ligne %>% 
          ungroup() %>% 
          filter(LIGNE == input$choix_ligne) %>% 
          select(TRNC_HORR, type_jour, NB_VALD) %>% 
          rename(VALD = NB_VALD)
        return(ss_tbl)
        
      } else {                                       # LIGNE PCT
        ss_tbl <- profil_horaire_ligne %>% 
          ungroup() %>% 
          filter(LIGNE == input$choix_ligne) %>% 
          select(TRNC_HORR, type_jour, PCT_VALD) %>% 
          rename(VALD = PCT_VALD)
        return(ss_tbl)
      }
      
    }
    
    
  })  
  
  # Graphique profil horaire ---------------------------------------------
  
  # 1. Graphique des vacances -----------------------------------------------
  
  output$graph_p_h_vacs <- renderBillboarder({
    if(isTRUE(input$type_valeur_horaire)){
      graph_profil_hor(data = ss_tbl_profil_hor(), 
                       jour = "vacances", 
                       title = "Vacances", 
                       ylab = 'validations moyenne par heure', 
                       col = colligne(), 
                       percent = !isTRUE(input$type_valeur_horaire))
    } else {
      graph_profil_hor(data = ss_tbl_profil_hor(), 
                       jour = "vacances", 
                       title = "Vacances", 
                       ylab = '% de validation par heure', 
                       col = colligne(), 
                       percent = !isTRUE(input$type_valeur_horaire))
    }
  })
  
  
  # 2. Graphique du weekend -------------------------------------------------
  
  output$graph_p_h_we <- renderBillboarder({
    graph_profil_hor(data = ss_tbl_profil_hor(), 
                     jour = "weekend", 
                     title = "Weekend", 
                     col = colligne(), 
                     percent = !isTRUE(input$type_valeur_horaire))
  })
  
  
  # 3. Graphique des Jours ouvres -------------------------------------------
  
  output$graph_p_h_jouv <- renderBillboarder({
    graph_profil_hor(data = ss_tbl_profil_hor(), 
                     jour = "Jour ouvre", 
                     title = "Jour ouvr\u00e9s", 
                     col = colligne(), 
                     percent = !isTRUE(input$type_valeur_horaire))  
  })
  
  
} # end script