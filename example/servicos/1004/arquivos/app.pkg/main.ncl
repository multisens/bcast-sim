<?xml version="1.0" encoding="UTF-8"?>
<ncl id="nclExample" xmlns="http://www.ncl.org.br/NCL4.0/MainDTVProfile">
    <head>
        <regionBase>
            <region id="panelRegion" left="5%" top="5%" width="30%" height="30%" zIndex="1"/>
            <region id="captionRegion" left="5%" top="37%" width="60%" height="8%" zIndex="2"/>
        </regionBase>
        <descriptorBase>
            <descriptor id="panelDescriptor" region="panelRegion"/>
            <descriptor id="captionDescriptor" region="captionRegion"/>
        </descriptorBase>
    </head>
    <body>
        <port id="panelPort" component="panel"/>
        <port id="captionPort" component="caption"/>
        <media id="panel" src="media/panel.svg" descriptor="panelDescriptor"/>
        <media id="caption" src="media/caption.txt" descriptor="captionDescriptor"/>
    </body>
</ncl>
