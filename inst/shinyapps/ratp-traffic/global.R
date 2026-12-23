
#  ------------------------------------------------------------------------
#
# Title : RATP validations - Global
#    By : Philippine
#  Date : 2018-08-07
#  Adapted by shinyglass on 2026-12-23 for current sf and station-level totals.
#    
#  ------------------------------------------------------------------------




# Packages ----------------------------------------------------------------

library(dplyr)
library(shiny)
library(shinydashboard)
library(shinythemes)
library(shinyWidgets)
library(leaflet)
library(leaflet.extras)
library(stringr)
library(scales)
library(billboarder)
library(sf)


# funs --------------------------------------------------------------------

source("funs/box_icon.R")
source("funs/graph_profil_horaire.R")
source("funs/descriptif_application.R")



# datas -------------------------------------------------------------------

lignes_metro <- readRDS("datas/lignes_metro.rds")
info_ligne <- readRDS("datas/info_ligne.rds")
NVALDTOT_STAT_CATJOUR_LIGNE <- readRDS("datas/NVALDTOT_STAT_CATJOUR_LIGNE.rds")
validation <- readRDS("datas/validation_metro.rds")
profil_horaire_ligne <- readRDS("datas/profil_horaire_ligne.rds")
profil_horaire_global <- readRDS("datas/profil_horaire_global.rds")
plan_metro <- readRDS("datas/plan_metro.rds")
metrolines <- c("1","2","3","3bis","4","5","6","7","7bis","8","9","10","11","12","13","14")
# Upgrade the old sf metadata from its recorded EPSG code without
# transforming or rewriting the original geographic data.
crs <- unclass(attr(plan_metro$geometry, "crs"))
if (!is.null(crs$epsg) && is.null(crs$wkt)) {
  attr(plan_metro$geometry, "crs") <- sf::st_crs(crs$epsg)
}

# There is one daily observation per station. At a transfer station there
# can be multiple entries in the list of lines. Keep one pin per station.
station_locations <- NVALDTOT_STAT_CATJOUR_LIGNE %>%
  group_by(ID_ARRET) %>%
  summarise(
    stop_lat = first(stop_lat), stop_lon = first(stop_lon),
    routes = paste(unique(sub("b$", " bis", LIGNE)), collapse = ", "),
    fill = if (n_distinct(LIGNE) > 1) "#007763" else first(Code_hexa),
    .groups = "drop"
  )
stopifnot(!anyDuplicated(station_locations$ID_ARRET),
          all(validation$ID_ARRET %in% station_locations$ID_ARRET))

couleur_ligne <- data.frame(
  LIGNE = c("1", "2", "3", "3b", "4", "5", "6", "7", "7b", "8", "9", "10", "11", "12", "13", "14"), 
  code_hexa = c("#FFCD00","#003CA6","#837902","#6EC4E8","#CF009E","#FF7E2E","#6ECA97","#FA9ABA",
                "#6ECA97","#E19BDF","#B6BD00","#C9910D","#704B1C","#007852","#6EC4E8","#62259D"),
  stringsAsFactors = FALSE
)
couleur_ligne$LIGNE <- ordered(x = couleur_ligne$LIGNE, couleur_ligne$LIGNE)
