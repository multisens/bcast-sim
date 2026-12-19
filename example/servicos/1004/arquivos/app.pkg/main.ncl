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
        <connectorBase>
            <causalConnector id="onKeySelectionStop">
                <connectorParam name="key"/>
                <simpleCondition role="onSelection" key="$key"/>
                <simpleAction role="stop"/>
            </causalConnector>
            <causalConnector id="onKeySelectionStart">
                <connectorParam name="key"/>
                <simpleCondition role="onSelection" key="$key"/>
                <simpleAction role="start"/>
            </causalConnector>
            <causalConnector id="onKeySelectionSet">
                <connectorParam name="key"/>
                <connectorParam name="var"/>
                <simpleCondition role="onSelection" key="$key"/>
                <simpleAction role="set" value="$var"/>
            </causalConnector>
        </connectorBase>
    </head>
    <body>
        <port id="panelPort" component="panel"/>
        <port id="captionPort" component="caption"/>
        <media id="panel" src="media/panel.svg" descriptor="panelDescriptor"/>
        <media id="caption" src="media/caption.txt" descriptor="captionDescriptor">
            <property name="fontColor" value="white"/>
        </media>
        <link id="hideCaption" xconnector="onKeySelectionStop">
            <bind role="onSelection" component="panel">
                <bindParam name="key" value="RED"/>
            </bind>
            <bind role="stop" component="caption"/>
        </link>
        <link id="showCaption" xconnector="onKeySelectionStart">
            <bind role="onSelection" component="panel">
                <bindParam name="key" value="GREEN"/>
            </bind>
            <bind role="start" component="caption"/>
        </link>
        <media id="remote" src="media/panel.svg">
            <property name="device" value="ncl-360-vr"/>
            <property name="width" value="50%"/>
        </media>
        <effect id="wind" type="WindType">
            <property name="intensityValue" value="5"/>
        </effect>
        <link id="startRemote" xconnector="onKeySelectionStart">
            <bind role="onSelection" component="panel">
                <bindParam name="key" value="BLUE"/>
            </bind>
            <bind role="start" component="remote"/>
        </link>
        <link id="startWind" xconnector="onKeySelectionStart">
            <bind role="onSelection" component="panel">
                <bindParam name="key" value="BLUE"/>
            </bind>
            <bind role="start" component="wind"/>
        </link>
        <link id="strongerWind" xconnector="onKeySelectionSet">
            <bind role="onSelection" component="panel">
                <bindParam name="key" value="GREEN"/>
            </bind>
            <bind role="set" component="wind" interface="intensityValue">
                <bindParam name="var" value="8"/>
            </bind>
        </link>
        <link id="stopRemote" xconnector="onKeySelectionStop">
            <bind role="onSelection" component="panel">
                <bindParam name="key" value="YELLOW"/>
            </bind>
            <bind role="stop" component="remote"/>
        </link>
        <link id="stopWind" xconnector="onKeySelectionStop">
            <bind role="onSelection" component="panel">
                <bindParam name="key" value="YELLOW"/>
            </bind>
            <bind role="stop" component="wind"/>
        </link>
    </body>
</ncl>
