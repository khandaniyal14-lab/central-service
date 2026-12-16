import api from './apiClient'

export function createProject(name: string) {
  return api.post('/project/create', {
    name
  })
}

export function getProjects() {
  return api.get('/project/list')
}

export function deleteProject(projectId: number) {
  return api.delete(`/project/${projectId}`)
}
