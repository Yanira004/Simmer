import React from "react";
import { View, Text, StyleSheet } from 'react-native'

export default function CatalogScreen(){
    return (
        <View style={StyleSheet.container}>
            <Text style={StyleSheet.title}>Catalog</Text>
            <Text>The ingredients and recipes catalog will appear here.</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff'},
    title: {fontSize: 22, fontWeight: 'bold', marginBottom: 8},
});