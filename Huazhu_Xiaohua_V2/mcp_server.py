"""Read-only local MCP data provider. No arbitrary filesystem paths or member access."""
from pathlib import Path
import json
from mcp.server.fastmcp import FastMCP
ROOT=Path(__file__).resolve().parent
mcp=FastMCP('xiaohua-classroom-readonly')
@mcp.resource('xiaohua://catalogue')
def catalogue()->str:return (ROOT/'data/hotels.json').read_text()
@mcp.resource('xiaohua://rules')
def rules()->str:return (ROOT/'data/kb.json').read_text()
@mcp.resource('xiaohua://materials')
def materials()->str:return (ROOT/'data/materials.json').read_text()
@mcp.resource('xiaohua://client-research')
def client_research()->str:return (ROOT/'data/client-knowledge.json').read_text()
@mcp.resource('xiaohua://demo-members')
def demo_members()->str:return (ROOT/'data/members.json').read_text()
@mcp.resource('xiaohua://demo-member-ledger')
def demo_ledger()->str:return (ROOT/'data/member-events.json').read_text()
@mcp.resource('xiaohua://member2-catalogue')
def member2_catalogue()->str:return (ROOT/'data/member2-catalogue.json').read_text()
@mcp.resource('xiaohua://demo-interactions')
def demo_interactions()->str:return (ROOT/'data/interaction-events.json').read_text()
@mcp.tool()
def get_data_manifest()->dict:
    return {'kb_version':'2.0.0','knowledge_version':'member2-2026-12-03-v1','mode':'classroom','model_connected':False,'resources':['xiaohua://catalogue','xiaohua://rules','xiaohua://materials','xiaohua://client-research','xiaohua://demo-members','xiaohua://demo-member-ledger','xiaohua://member2-catalogue','xiaohua://demo-interactions'],'official_originals_verified':False}
if __name__=='__main__':mcp.run(transport='stdio')
